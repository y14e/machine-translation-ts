let isInitialized = false;

export function detectMachineTranslation(): () => void {
  if (isInitialized) {
    console.warn('Already initialized');
    return () => {};
  }

  const root = document.documentElement;
  const title = document.querySelector('title');

  if (!title) {
    throw new Error('Missing <title> element');
  }

  const language = new Intl.Locale(navigator.language).language;
  const strategies = [
    {
      attribute: 'class',
      element: root,
      test: () => [...root.classList].some((className) => /translated-(ltr|rtl)/.test(className)),
    },
    {
      attribute: '_msttexthash',
      element: title,
      test: () => title.hasAttribute('_msttexthash'),
    },
    {
      attribute: 'lang',
      element: root,
      test: () => new Intl.Locale(root.lang).language !== language,
    },
  ] as const;

  const map = new Map<Element, Set<string>>();
  strategies.map(({ attribute, element }) =>
    (map.get(element) ?? map.set(element, new Set()).get(element))?.add(attribute),
  );
  let timer: ReturnType<typeof requestAnimationFrame> | undefined;

  function onMutate(): void {
    if (timer !== undefined) {
      return;
    }

    timer = requestAnimationFrame(() => {
      if (!strategies.some((strategy) => strategy.test())) {
        return;
      }

      window.dispatchEvent(new CustomEvent('machinetranslationdetected'));
      observer?.disconnect();
      observer = null;
    });
  }

  let observer: MutationObserver | null = new MutationObserver(onMutate);

  for (const [element, attributes] of map) {
    observer.observe(element, { attributeFilter: [...attributes] });
  }

  isInitialized = true;

  return () => {
    observer?.disconnect();
    observer = null;

    if (timer !== undefined) {
      cancelAnimationFrame(timer);
      timer = undefined;
    }

    map.clear();
    isInitialized = false;
  };
}
