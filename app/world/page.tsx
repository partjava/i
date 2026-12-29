export default function WorldPage() {
  return (
    <div className="fixed inset-0 z-10 overflow-hidden select-none bg-[#182942]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/mansion/poster.webp"
        alt="禾硙书房·Unolgy 浮光屿 3D 海景别墅空间"
        decoding="sync"
        draggable={false}
        className="w-full h-full object-cover object-center pointer-events-none"
        {...({ fetchPriority: 'high' } as any)}
      />
    </div>
  );
}
