import { getFeedbacks, getTripStories } from "@/lib/data-store";
import { StoriesAndFeedbackTabs } from "@/components/stories/StoriesAndFeedbackTabs";

export const dynamic = "force-dynamic";

export default async function StoriesPage() {
  const [stories, feedbacks] = await Promise.all([
    getTripStories(),
    getFeedbacks(),
  ]);

  return (
    <div className="bg-stone-bg pb-20">
      <section className="bg-topo-dark py-14 text-stone-bg">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-ember">
            Nhật ký Về Rừng
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-white sm:text-5xl">
            Các chuyến đi đã qua & Feedback thực tế
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-stone-bg/75">
            Ghi lại thời tiết thật, những bước chân thật và cảm nhận không chỉnh sửa của những
            người đã cùng Về Rừng đi qua các đỉnh núi Tây Bắc.
          </p>
        </div>
      </section>

      <div className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <StoriesAndFeedbackTabs stories={stories} feedbacks={feedbacks} />
      </div>
    </div>
  );
}
