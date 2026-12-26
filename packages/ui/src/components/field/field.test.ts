import { mount } from "@vue/test-utils";
import { nextTick, ref } from "vue";
import { describe, expect, it } from "vitest";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  FieldValidity,
} from "./index";

describe("Field", () => {
  it("wires the label, control, description and error", () => {
    const Host = defineComponent({
      render() {
        return h(Field, { id: "email", invalid: true }, () => [
          h(FieldLabel, () => "Email"),
          h(FieldControl, { type: "email" }),
          h(FieldDescription, () => "We never share it."),
          h(FieldError, () => "Email is required."),
        ]);
      },
    });
    const wrapper = mount(Host);

    expect(wrapper.attributes("data-slot")).toBe("field");
    expect(wrapper.find("[data-slot=field-label]").attributes("for")).toBe("email");
    expect(wrapper.find("[data-slot=field-control]").attributes("id")).toBe("email");
    expect(wrapper.find("[data-slot=field-control]").attributes("aria-invalid")).toBe("true");
    expect(wrapper.find("[data-slot=field-control]").attributes("aria-describedby")).toBe(
      "email-error",
    );
    expect(wrapper.find("[data-slot=field-error]").text()).toBe("Email is required.");
  });

  it("hides the error until the field is invalid", () => {
    const wrapper = mount(Field, {
      slots: { default: () => h(FieldError, () => "Nope") },
    });
    expect(wrapper.find("[data-slot=field-error]").exists()).toBe(false);
  });

  it("keeps the supplied context reactive after field props change", async () => {
    const id = ref("before");
    const invalid = ref(false);
    const Host = defineComponent({
      setup: () => ({ id, invalid }),
      render() {
        return h(Field, { id: id.value, invalid: invalid.value }, () => [
          h(FieldControl),
          h(FieldError, () => "Broken"),
        ]);
      },
    });
    const wrapper = mount(Host);
    expect(wrapper.find("[data-slot=field-control]").attributes("id")).toBe("before");
    expect(wrapper.find("[data-slot=field-error]").exists()).toBe(false);

    id.value = "after";
    invalid.value = true;
    await nextTick();
    expect(wrapper.find("[data-slot=field-control]").attributes("id")).toBe("after");
    expect(wrapper.find("[data-slot=field-control]").attributes("aria-invalid")).toBe("true");
    expect(wrapper.find("[data-slot=field-error]").text()).toBe("Broken");
  });

  it("omits the marker margin after full-width optional brackets", () => {
    const wrapper = mount(FieldLabel, {
      props: { optional: "（选填）" },
      slots: { default: () => "Name" },
    });
    expect(wrapper.find("[data-slot=label-optional]").classes()).not.toContain("ml-1");
  });

  it("renders the default and custom optional markers", () => {
    const defaultMarker = mount(FieldLabel, {
      props: { optional: true },
      slots: { default: () => "Name" },
    });
    expect(defaultMarker.find("[data-slot=label-optional]").text()).toBe("(optional)");

    const customMarker = mount(FieldLabel, {
      props: { optional: "可选" },
      slots: { default: () => "Name" },
    });
    expect(customMarker.find("[data-slot=label-optional]").text()).toBe("可选");
  });

  it("lets callers override part attributes and register custom ids", async () => {
    const Host = defineComponent({
      render() {
        return h(
          Field,
          {
            id: "email",
            invalid: true,
            "data-slot": "custom-field",
            class: ["custom-field-class"],
          },
          () => [
            h(
              FieldLabel,
              { as: "span", for: "external", "data-slot": "custom-label", class: "custom-label" },
              () => "Email",
            ),
            h(FieldControl, {
              id: "custom-control",
              type: "email",
              "data-slot": "custom-control-slot",
              class: "custom-control",
            }),
            h(
              FieldDescription,
              { id: "custom-description", "data-slot": "custom-description-slot" },
              () => "We never share it.",
            ),
            h(
              FieldError,
              {
                id: "custom-error",
                role: "status",
                "data-slot": "custom-error-slot",
                class: "custom-error",
              },
              () => "Email is required.",
            ),
          ],
        );
      },
    });
    const wrapper = mount(Host);
    await nextTick();
    const root = wrapper.find("[data-slot=custom-field]");
    expect(root.classes()).toContain("custom-field-class");

    const label = wrapper.find("[data-slot=custom-label]");
    expect(label.element.tagName).toBe("SPAN");
    expect(label.attributes("for")).toBe("external");
    expect(label.classes()).toContain("custom-label");

    const control = wrapper.find("[data-slot=custom-control-slot]");
    expect(control.attributes("id")).toBe("custom-control");
    expect(control.attributes("aria-describedby")).toBe("custom-error");
    expect(control.classes()).toContain("custom-control");

    const description = wrapper.find("[data-slot=custom-description-slot]");
    expect(description.attributes("id")).toBe("custom-description");

    const error = wrapper.find("[data-slot=custom-error-slot]");
    expect(error.attributes("id")).toBe("custom-error");
    expect(error.attributes("role")).toBe("status");
    expect(error.classes()).toContain("custom-error");
  });

  it("supports polymorphic items and custom sizes", () => {
    const wrapper = mount(FieldItem, {
      props: { as: "section", size: "sm" },
      attrs: { "data-slot": "custom-item", class: ["custom-item-class"] },
      slots: { default: () => "Item" },
    });
    expect(wrapper.element.tagName).toBe("SECTION");
    expect(wrapper.attributes("data-slot")).toBe("custom-item");
    expect(wrapper.classes()).toContain("custom-item-class");
    expect(wrapper.classes()).toContain("text-caption");
  });

  it("exposes FieldRoot validity to FieldValidity", () => {
    const wrapper = mount(Field, {
      props: { invalid: true },
      slots: {
        default: () =>
          h(FieldValidity, null, {
            default: ({ validity }: { validity: { valid: boolean | null } }) =>
              `valid:${String(validity.valid)}`,
          }),
      },
    });
    expect(wrapper.text()).toContain("valid:false");
  });

  it("supports forceMount and match on errors", () => {
    const forced = mount(Field, {
      slots: { default: () => h(FieldError, { forceMount: true }, () => "Always shown") },
    });
    expect(forced.find("[data-slot=field-error]").text()).toBe("Always shown");

    const matched = mount(Field, {
      props: { invalid: true },
      slots: { default: () => h(FieldError, { match: false }, () => "Hidden") },
    });
    expect(matched.find("[data-slot=field-error]").exists()).toBe(false);
  });
});
