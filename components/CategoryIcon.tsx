type IconCat = {
  icon_type: string;
  flag?: string | null;
  flag_code?: string | null;
};

export default function CategoryIcon({ cat, size = 44 }: { cat: IconCat; size?: number }) {
  const box = { width: size, height: size };

  if (cat.icon_type === "star") {
    return (
      <span
        style={box}
        className="flex shrink-0 items-center justify-center rounded-full bg-[#f5c518] text-2xl text-white"
      >
        ★
      </span>
    );
  }
  if (cat.icon_type === "book") {
    return (
      <span
        style={box}
        className="flex shrink-0 items-center justify-center rounded-full bg-[#4caf50] text-xl"
      >
        📚
      </span>
    );
  }
  if (cat.flag_code) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`https://flagcdn.com/w80/${cat.flag_code.toLowerCase()}.png`}
        alt=""
        style={box}
        loading="lazy"
        className="shrink-0 rounded-full border border-gray-200 bg-white object-cover"
      />
    );
  }
  return (
    <span
      style={box}
      className="flex shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-3xl leading-none"
    >
      {cat.flag || "🏳️"}
    </span>
  );
}
