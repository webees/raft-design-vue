import { describe, expect, it } from "vitest";

import {
  MOUSE_DRAG_DISTANCE_PX,
  TOUCH_DRAG_DISTANCE_PX,
  TOUCH_DRAG_HOLD_MS,
  TOUCH_DRAG_TOLERANCE_PX,
} from "./drag-constants";
import {
  HoldThenMoveTouchSensor,
  MouseOnlyPointerSensor,
  useHoldThenMoveTouchSensor,
  useMouseOnlyPointerSensor,
} from "./touch-drag";

describe("touch drag sensors", () => {
  it("exposes the documented defaults and custom activation thresholds", () => {
    const mouse = new MouseOnlyPointerSensor();
    expect(mouse.kind).toBe("mouse");
    expect(mouse.distance).toBe(MOUSE_DRAG_DISTANCE_PX);
    expect(new MouseOnlyPointerSensor(3).distance).toBe(3);

    const touch = new HoldThenMoveTouchSensor();
    expect(touch.kind).toBe("touch");
    expect(touch.holdMs).toBe(TOUCH_DRAG_HOLD_MS);
    expect(touch.tolerance).toBe(TOUCH_DRAG_TOLERANCE_PX);
    expect(touch.distance).toBe(TOUCH_DRAG_DISTANCE_PX);
    const custom = new HoldThenMoveTouchSensor({ distance: 4, holdMs: 250, tolerance: 3 });
    expect(custom.holdMs).toBe(250);
    expect(custom.tolerance).toBe(3);
    expect(custom.distance).toBe(4);
  });

  it("constructs sensors through the Vue-facing helpers", () => {
    expect(useMouseOnlyPointerSensor(7)).toEqual(new MouseOnlyPointerSensor(7));
    expect(useMouseOnlyPointerSensor()).toEqual(new MouseOnlyPointerSensor());
    expect(useHoldThenMoveTouchSensor({ holdMs: 100 })).toEqual(
      new HoldThenMoveTouchSensor({ holdMs: 100 }),
    );
    expect(useHoldThenMoveTouchSensor()).toEqual(new HoldThenMoveTouchSensor());
  });
});
