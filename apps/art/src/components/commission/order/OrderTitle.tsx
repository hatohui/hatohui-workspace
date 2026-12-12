export function OrderTitle({ title }: { title: string }) {
  return (
    <h1 className="truncate font-serif text-[26px] leading-8 font-semibold">
      {title}
    </h1>
  );
}
