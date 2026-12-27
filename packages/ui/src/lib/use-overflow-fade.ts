import { ref } from "vue";

import type { ScrollAreaEdges } from "../components/scroll-area/types";

/** ScrollArea's `fade`, only while the area has something to scroll. */
export function useOverflowFade(onEdgeChange?: (edges: ScrollAreaEdges) => void) {
  const fade = ref(false);
  const handleEdgeChange = (edges: ScrollAreaEdges) => {
    fade.value = !(edges.top && edges.bottom && edges.left && edges.right);
    onEdgeChange?.(edges);
  };
  return { fade, onEdgeChange: handleEdgeChange };
}
