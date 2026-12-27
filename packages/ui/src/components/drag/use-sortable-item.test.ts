import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { describe, expect, it, vi } from "vitest";
import type { DragEngine } from "../../lib/drag-engine";
import { provideDragEngine } from "./drag-context";
import { useSortableItem } from "./use-sortable-item";

type Active = { id: string; over?: { id: string } } | null;

function createEngine() {
  const active = ref<Active>(null);
  const offDraggable = vi.fn();
  const offDroppable = vi.fn();
  const engine = {
    active,
    registerDraggable: vi.fn(() => offDraggable),
    registerDroppable: vi.fn(() => offDroppable),
    startPointer: vi.fn(),
    keyboard: {
      start: vi.fn(),
      drop: vi.fn(),
      cancel: vi.fn(),
      move: vi.fn(),
    },
  };
  return { active, engine, offDraggable, offDroppable };
}

function mountItem(
  options: {
    data?: Record<string, unknown>;
    disabled?: boolean;
    id?: string;
    provideEngine?: boolean;
    useTarget?: boolean;
  } = {},
) {
  const engine = options.provideEngine ? createEngine() : undefined;
  const id = ref(options.id ?? "a");
  const target = ref<HTMLElement | null>(null);
  let api!: ReturnType<typeof useSortableItem>;
  const Item = defineComponent({
    setup() {
      api = useSortableItem({
        id: () => id.value,
        data: () => options.data,
        disabled: () => options.disabled,
        ...(options.useTarget ? { target } : {}),
      });
      return () =>
        h("div", {
          ref: options.useTarget ? target : api.elementRef,
          "data-testid": "item",
        });
    },
  });
  const Host = defineComponent({
    setup() {
      if (engine) provideDragEngine(engine.engine as unknown as DragEngine);
      return () => h(Item);
    },
  });
  const wrapper = mount(Host);
  return { api, engine, id, target, wrapper };
}

describe("useSortableItem", () => {
  it("stays inert without an engine or a bound element", () => {
    const { api } = mountItem();
    expect(api.dragging.value).toBe(false);
    expect(api.over.value).toBe(false);
    api.onPointerDown(new MouseEvent("pointerdown") as unknown as PointerEvent);
    api.onKeydown(new KeyboardEvent("keydown", { code: "Space" }));
    api.elementRef.value = null;
    api.onPointerDown(new MouseEvent("pointerdown") as unknown as PointerEvent);
    api.onKeydown(new KeyboardEvent("keydown", { code: "Space" }));
  });

  it("registers through a target ref, reads reactive options and cleans up", async () => {
    const { api, engine, id, target, wrapper } = mountItem({
      provideEngine: true,
      useTarget: true,
      id: "t",
      data: { value: 1 },
      disabled: true,
    });
    await nextTick();
    expect(engine?.engine.registerDraggable).toHaveBeenCalledTimes(1);
    expect(engine?.engine.registerDroppable).toHaveBeenCalledTimes(1);
    const calls = vi.mocked(engine!.engine.registerDraggable).mock.calls as unknown as Array<
      [Record<string, unknown>]
    >;
    const registration = calls[0]![0] as {
      id: string;
      data: Record<string, unknown>;
      disabled: boolean;
      element: HTMLElement;
    };
    expect(registration.id).toBe("t");
    expect(registration.data).toEqual({ value: 1 });
    expect(registration.disabled).toBe(true);
    expect(registration.element).toBe(wrapper.get("[data-testid=item]").element);
    id.value = "next";
    expect(registration.id).toBe("next");

    engine!.active.value = { id: "next" };
    expect(api.dragging.value).toBe(true);
    expect(api.over.value).toBe(false);
    engine!.active.value = { id: "next", over: { id: "next" } };
    expect(api.over.value).toBe(true);

    target.value = null;
    await nextTick();
    expect(engine!.offDraggable).toHaveBeenCalledTimes(1);
    expect(engine!.offDroppable).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it("starts pointer drags and handles keyboard start, drop, cancel and moves", async () => {
    const { api, engine, wrapper } = mountItem({ provideEngine: true });
    await nextTick();
    const element = wrapper.get("[data-testid=item]").element;
    api.onPointerDown(new MouseEvent("pointerdown") as unknown as PointerEvent);
    expect(engine?.engine.startPointer).toHaveBeenCalledWith(expect.any(Object), {
      data: {},
      disabled: false,
      element,
      id: "a",
    });

    const space = (): KeyboardEvent => {
      const event = new KeyboardEvent("keydown", { code: "Space", cancelable: true });
      api.onKeydown(event);
      return event;
    };
    const started = space();
    expect(engine?.engine.keyboard.start).toHaveBeenCalledTimes(1);
    expect(started.defaultPrevented).toBe(true);

    engine!.active.value = { id: "other" };
    space();
    expect(engine?.engine.keyboard.drop).not.toHaveBeenCalled();

    engine!.active.value = { id: "a" };
    space();
    expect(engine?.engine.keyboard.drop).toHaveBeenCalledTimes(1);

    engine!.active.value = null;
    api.onKeydown(new KeyboardEvent("keydown", { code: "ArrowDown" }));
    expect(engine?.engine.keyboard.move).not.toHaveBeenCalled();

    engine!.active.value = { id: "a" };
    const escapeEvent = new KeyboardEvent("keydown", { code: "Escape", cancelable: true });
    api.onKeydown(escapeEvent);
    expect(escapeEvent.defaultPrevented).toBe(true);
    expect(engine?.engine.keyboard.cancel).toHaveBeenCalledTimes(1);
    for (const code of ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"]) {
      api.onKeydown(new KeyboardEvent("keydown", { code, cancelable: true }));
    }
    expect(engine?.engine.keyboard.move.mock.calls.map(([direction]) => direction)).toEqual([
      "down",
      "up",
      "left",
      "right",
    ]);
    api.onKeydown(new KeyboardEvent("keydown", { code: "Enter" }));
    expect(engine?.engine.keyboard.move).toHaveBeenCalledTimes(4);
  });
});
