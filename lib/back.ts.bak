// سجل تنقل حقيقي: الرجوع يقفل أي بانل/شيت مفتوح الأول، وبعدين يرجع خطوة لورا.
// مفيش خروج من التطبيق من زرار الرجوع خالص.
type Handler = () => boolean;

const handlers: Handler[] = [];

export function registerBack(h: Handler) {
  handlers.unshift(h);
  return () => {
    const i = handlers.indexOf(h);
    if (i >= 0) handlers.splice(i, 1);
  };
}

export function runBack(): boolean {
  for (const h of handlers) {
    try {
      if (h()) return true;
    } catch {
      /* تجاهل */
    }
  }
  return false;
}
