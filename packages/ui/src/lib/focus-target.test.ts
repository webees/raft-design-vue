import { describe, expect, it, vi } from "vitest";

import { createFocusHandlers, createPropFocusHandlers } from "./focus-target";

describe("focus target handlers", () => {
  it("lets callers handle the event before applying the default target", () => {
    const target = document.createElement("button");
    document.body.append(target);
    const callback = vi.fn();
    const { onOpenAutoFocus } = createPropFocusHandlers({
      initialFocus: target,
      onOpenAutoFocus: callback,
    });
    const event = new Event("open-auto-focus", { cancelable: true });

    onOpenAutoFocus(event);

    expect(callback).toHaveBeenCalledWith(event);
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(target);
    target.remove();
  });

  it("respects caller cancellation and boolean targets", () => {
    const callback = vi.fn((event: Event) => event.preventDefault());
    const { onCloseAutoFocus } = createFocusHandlers(
      () => true,
      () => false,
      { onCloseAutoFocus: callback },
    );
    const cancelled = new Event("close-auto-focus", { cancelable: true });
    onCloseAutoFocus(cancelled);
    expect(cancelled.defaultPrevented).toBe(true);

    const blocked = createFocusHandlers(
      () => true,
      () => false,
    );
    const event = new Event("close-auto-focus", { cancelable: true });
    blocked.onCloseAutoFocus(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it("restores the target if the closing focus scope reverts focus in the same event", async () => {
    const previous = document.createElement("button");
    const target = document.createElement("button");
    document.body.append(previous, target);
    previous.focus();
    const { onCloseAutoFocus } = createFocusHandlers(
      () => true,
      () => target,
    );
    const event = new Event("close-auto-focus", { cancelable: true });

    onCloseAutoFocus(event);
    previous.focus();
    await Promise.resolve();

    expect(document.activeElement).toBe(target);
    target.remove();
    previous.remove();
  });

  it("restores the target after an enclosing focus trap releases on a later task", async () => {
    const previous = document.createElement("button");
    const target = document.createElement("button");
    document.body.append(previous, target);
    previous.focus();
    let trapping = true;
    const redirectFocus = (event: FocusEvent) => {
      if (trapping && event.target !== previous) previous.focus();
    };
    document.addEventListener("focusin", redirectFocus);

    try {
      const { onCloseAutoFocus } = createFocusHandlers(
        () => true,
        () => target,
      );
      const event = new Event("close-auto-focus", { cancelable: true });
      onCloseAutoFocus(event);
      document.defaultView?.setTimeout(() => {
        trapping = false;
      }, 0);

      await vi.waitFor(() => expect(document.activeElement).toBe(target));
    } finally {
      document.removeEventListener("focusin", redirectFocus);
      target.remove();
      previous.remove();
    }
  });

  it("restores an explicit target after the focus scope already prevented close", async () => {
    const previous = document.createElement("button");
    const target = document.createElement("button");
    document.body.append(previous, target);
    previous.focus();
    const { onCloseAutoFocus } = createFocusHandlers(
      () => true,
      () => target,
    );
    const event = new Event("close-auto-focus", { cancelable: true });
    event.preventDefault();

    onCloseAutoFocus(event);
    previous.focus();

    await Promise.resolve();

    expect(document.activeElement).toBe(target);
    target.remove();
    previous.remove();
  });

  it("still lets a close handler cancel an already-prevented event", () => {
    const previous = document.createElement("button");
    const target = document.createElement("button");
    document.body.append(previous, target);
    previous.focus();
    const { onCloseAutoFocus } = createFocusHandlers(
      () => true,
      () => target,
      {
        onCloseAutoFocus: (event) => event.preventDefault(),
      },
    );
    const event = new Event("close-auto-focus", { cancelable: true });
    event.preventDefault();

    onCloseAutoFocus(event);

    expect(document.activeElement).toBe(previous);
    target.remove();
    previous.remove();
  });
});
