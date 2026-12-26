import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../button";
import {
  FileAction,
  FileActions,
  FileContent,
  FileImage,
  FileMeta,
  FileMetaItem,
  FileName,
  FileRow,
  FileRowOpen,
  FilesList,
  FilesPanel,
  FilesViewport,
  FileThumbnail,
} from ".";

const Files = defineComponent({
  setup() {
    return () =>
      h(FilesPanel, { "aria-label": "Files" }, () => [
        h(FilesViewport, () =>
          h(FilesList, () =>
            h(FileRow, () => [
              h(FileRowOpen, { "aria-label": "Open launch-plan.pdf" }, () => [
                h(FileThumbnail, () =>
                  h(FileImage, {
                    src: "/launch-plan.png",
                    alt: "",
                    fit: "contain",
                  }),
                ),
                h(FileContent, () => [
                  h(FileName, () => "launch-plan.pdf"),
                  h(FileMeta, () => [
                    h(FileMetaItem, () => "184 KB"),
                    h(FileMetaItem, () => "Yesterday, 4:18 PM"),
                  ]),
                ]),
              ]),
              h(FileActions, () => [
                h(FileAction, { "aria-label": "Jump to original message" }, () => "↗"),
                h(FileAction, { "aria-label": "Download file" }, () => "↓"),
              ]),
            ]),
          ),
        ),
      ]);
  },
});

describe("Files", () => {
  it("renders the panel, viewport, list and one row per file", () => {
    const wrapper = mount(Files);
    expect(wrapper.find("section[data-slot=files-panel]").exists()).toBe(true);
    expect(wrapper.find("[data-slot=files-viewport]").classes()).toContain("r-scroll-area");
    expect(wrapper.find("[data-slot=files-list]").exists()).toBe(true);
    expect(wrapper.findAll("[data-slot=file-row]")).toHaveLength(1);
    expect(wrapper.attributes("aria-label")).toBe("Files");
  });

  it("keeps row actions outside the row-open button", () => {
    const wrapper = mount(Files);
    const open = wrapper.find("button[data-slot=file-row-open]");
    const actions = wrapper.find("[data-slot=file-actions]");
    expect(open.attributes("type")).toBe("button");
    expect(open.element.contains(actions.element)).toBe(false);
    expect(actions.findAll("button")).toHaveLength(2);
    expect(open.text()).toContain("launch-plan.pdf");
    expect(open.text()).toContain("184 KB");
  });

  it("maps image fit to a data attribute and preserves native image props", () => {
    const wrapper = mount(Files);
    const image = wrapper.find("img[data-slot=file-image]");
    expect(image.attributes("data-fit")).toBe("contain");
    expect(image.attributes("src")).toBe("/launch-plan.png");
    expect(image.attributes("alt")).toBe("");
    expect(image.classes().join(" ")).toContain("data-[fit=contain]:object-contain");
  });

  it("renders file actions as ghost icon buttons by default", () => {
    const wrapper = mount(Files);
    const actions = wrapper.findAll("[data-slot=file-actions] button");
    const action = wrapper.findComponent(FileAction);
    expect(action.findComponent(Button).props("variant")).toBe("ghost");
    expect(action.findComponent(Button).props("size")).toBe("icon-md");
    expect(actions[0]?.attributes("aria-label")).toBe("Jump to original message");
  });

  it("supports rendering a slot as a child element", () => {
    const wrapper = mount(FilesList, {
      props: { asChild: true },
      slots: { default: () => h("ol", { "data-test": "files" }, [h("li", "one")]) },
    });
    expect(wrapper.element.tagName).toBe("OL");
    expect(wrapper.attributes("data-slot")).toBe("files-list");
    expect(wrapper.find("[data-test=files]").exists()).toBe(true);
  });

  it("lets callers override part data attributes and native props", () => {
    const wrapper = mount(FileRowOpen, {
      props: {
        type: "submit",
        disabled: true,
        "data-slot": "custom-row-open",
        "aria-label": "Open file",
      },
      slots: { default: "Open" },
    });
    expect(wrapper.element.tagName).toBe("BUTTON");
    expect(wrapper.attributes("type")).toBe("submit");
    expect(wrapper.attributes("disabled")).toBeDefined();
    expect(wrapper.attributes("data-slot")).toBe("custom-row-open");
    expect(wrapper.attributes("aria-label")).toBe("Open file");
  });

  it("forwards viewport overrides and exposes its scrolling element", async () => {
    const onScroll = vi.fn();
    const wrapper = mount(FilesViewport, {
      props: { overscroll: "auto", orientation: "horizontal" },
      attrs: { "data-slot": "custom-files-viewport", onScroll },
      slots: { default: "content" },
    });
    await wrapper.vm.$nextTick();
    expect(wrapper.attributes("data-slot")).toBe("custom-files-viewport");
    expect(wrapper.classes()).toContain("r-scroll-area__viewport");
    expect(wrapper.vm.el).toBe(wrapper.element);
    await wrapper.trigger("scroll");
    expect(onScroll).toHaveBeenCalledTimes(1);
  });

  it("lets explicit image attributes win over prop-derived values", () => {
    const wrapper = mount(FileImage, {
      props: { src: "/preview.png", alt: "Preview", fit: "contain", "data-fit": "cover" },
    });
    expect(wrapper.attributes("data-fit")).toBe("cover");
  });

  it("forwards button behavior and accessible attributes through FileAction", async () => {
    const onClick = vi.fn();
    const wrapper = mount(FileAction, {
      props: {
        disabled: true,
        focusableWhenDisabled: true,
        "data-slot": "custom-action",
        "aria-label": "Download",
      },
      attrs: { onClick },
      slots: { default: "↓" },
    });
    await wrapper.trigger("click");
    expect(onClick).not.toHaveBeenCalled();
    expect(wrapper.attributes("aria-disabled")).toBe("true");
    expect(wrapper.attributes("data-focusable-when-disabled")).toBeDefined();
    expect(wrapper.attributes("data-slot")).toBe("custom-action");
  });
});
