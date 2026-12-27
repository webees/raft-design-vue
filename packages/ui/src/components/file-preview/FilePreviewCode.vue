<script setup lang="ts">
import { filePreview } from "./file-preview.variants";

defineOptions({ name: "RaftFilePreviewCode", inheritAttrs: false });

const attrs = useAttrs();
const {
  code,
  codeAttributeLine,
  codeGlyph,
  codeRow,
  codeRowIndent,
  codeSelfClosingLine,
  codeStack,
  codeTagLine,
  codeTextLine,
  codeTextRow,
} = filePreview();
const codeClass = computed(() => code({ className: attrs.class as string }));
const rows = computed(() => [
  { row: codeRow(), open: "<", line: codeTagLine(), close: ">" },
  { row: codeRowIndent(), open: "<", line: codeAttributeLine(), close: ">" },
  { row: codeTextRow(), line: codeTextLine() },
  { row: codeRowIndent(), open: "</", line: codeAttributeLine(), close: ">" },
  { row: codeRowIndent(), open: "<", line: codeSelfClosingLine(), close: "/>" },
  { row: codeRow(), open: "</", line: codeTagLine(), close: ">" },
]);
</script>

<template>
  <span
    v-bind="{ ...attrs, class: undefined }"
    :aria-hidden="(attrs['aria-hidden'] as boolean | 'true' | 'false' | undefined) ?? true"
    :class="codeClass"
    :data-slot="(attrs['data-slot'] as string | undefined) ?? 'file-preview-code'"
  >
    <span :class="codeStack()">
      <span v-for="(line, index) in rows" :key="index" :class="line.row">
        <template v-if="line.open">
          <span :class="codeGlyph()">{{ line.open }}</span>
          <span :class="line.line" />
          <span :class="codeGlyph()">{{ line.close }}</span>
        </template>
        <span v-else :class="line.line" />
      </span>
    </span>
    <slot />
  </span>
</template>
