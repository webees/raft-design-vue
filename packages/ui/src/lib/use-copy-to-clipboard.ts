type CopyToClipboardOptions = {
  timeout?: number;
};

function legacyCopy(text: string) {
  const textarea = document.createElement("textarea");
  try {
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "0";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}

async function writeClipboard(text: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the synchronous copy command.
  }
  return legacyCopy(text);
}

/**
 * Clipboard writes with an honest result. `copied` only becomes true after the
 * browser accepted the write, and it clears after `timeout`.
 */
export function useCopyToClipboard(options: CopyToClipboardOptions = {}) {
  const { timeout = 1400 } = options;
  const copied = ref(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;

  function clear() {
    if (timer) clearTimeout(timer);
    timer = undefined;
  }

  async function copyText(text: string) {
    const copiedSuccessfully = await writeClipboard(text);
    if (!copiedSuccessfully) throw new Error("copy_failed");
    if (disposed) return;
    copied.value = true;
    clear();
    timer = setTimeout(() => {
      timer = undefined;
      copied.value = false;
    }, timeout);
  }

  function reset() {
    clear();
    copied.value = false;
  }

  onBeforeUnmount(() => {
    disposed = true;
    clear();
  });

  return { copied, copyText, reset };
}
