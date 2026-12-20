import { getSiteSettings, getTours } from "@/lib/data-store";
import { ReviewForm } from "@/components/stories/ReviewForm";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const [tours, settings] = await Promise.all([getTours(), getSiteSettings()]);

  return (
    <div className="bg-stone-bg pb-20">
      <section className="bg-topo-dark py-14 text-stone-bg">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-ember">
            Cảm ơn bạn đã đồng hành
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-white sm:text-4xl">
            Chia sẻ cảm nhận sau chuyến Về Rừng
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-stone-bg/75">
            Mỗi lời góp ý thật lòng giúp đội ngũ leader & porter làm tốt hơn trong những chuyến
            tiếp theo và giúp những người mới tự tin hơn khi bước vào rừng.
          </p>
        </div>
      </section>

      <div className="mx-auto mt-10 max-w-5xl px-4 sm:px-6">
        <ReviewForm tours={tours} settings={settings} />
      </div>
    </div>
  );
}
