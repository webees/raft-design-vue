import { inject, provide, toRaw, type InjectionKey } from "vue";

const actionEvents = new WeakMap<SelectAction, Event>();

interface SelectActionState {
  close?: boolean;
}

const selectActionStateKey: InjectionKey<SelectActionState> = Symbol("raft-select-action-state");

export function provideSelectActionState() {
  const state: SelectActionState = {};
  provide(selectActionStateKey, state);
  return state;
}

export function useSelectActionState() {
  return inject(selectActionStateKey, null);
}

export function rememberSelectActionEvent(action: SelectAction, event: Event) {
  actionEvents.set(toRaw(action), event);
}

export class SelectAction {
  constructor(
    readonly runAction: (event: Event) => void,
    readonly close = false,
  ) {}

  run() {
    const event = actionEvents.get(toRaw(this));
    if (event) this.runAction(event);
  }
}
