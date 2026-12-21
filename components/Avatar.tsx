import { avatarSvg } from "@/lib/avatars";

// يعرض الأفاتار (a0..a44). لو القيمة قديمة (إيموجي) يعرضها كنص.
export default function Avatar({
  id,
  size = 32,
  className = "",
}: {
  id?: string | null;
  size?: number;
  className?: string;
}) {
  const svg = avatarSvg(id);
  if (!svg) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center leading-none ${className}`}
        style={{ width: size, height: size, fontSize: size * 0.8 }}
      >
        {id || "👤"}
      </span>
    );
  }
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
