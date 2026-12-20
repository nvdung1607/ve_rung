import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, CloudSun, Compass, Users } from "lucide-react";
import { getTripStoryBySlug } from "@/lib/data-store";

export const dynamic = "force-dynamic";

export default async function TripStoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const story = await getTripStoryBySlug(slug);
  if (!story) notFound();

  return (
    <article className="bg-stone-bg pb-20">
      <div className="relative h-[420px] bg-forest-dark text-white">
        <img
          src={story.coverImage}
          alt={story.title}
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-dark via-forest-dark/50 to-transparent" />
        <div className="relative mx-auto flex h-full max-w-4xl flex-col justify-end px-4 pb-12 sm:px-6">
          <Link
            href="/nhat-ky"
            className="mb-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md hover:bg-white/25"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại Nhật ký
          </Link>
          <div className="flex flex-wrap gap-3 font-mono text-xs text-stone-bg/85">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-ember" />
              {story.tripDate}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-ember" />
              {story.guestCount} thành viên
            </span>
            <span className="inline-flex items-center gap-1">
              <CloudSun className="h-3.5 w-3.5 text-ember" />
              {story.weatherSummary}
            </span>
          </div>
          <h1 className="mt-3 font-serif text-3xl font-bold leading-tight sm:text-4xl">
            {story.title}
          </h1>
        </div>
      </div>

      <div className="mx-auto mt-10 max-w-4xl px-4 sm:px-6">
        <div className="rounded-3xl border border-stone-border bg-white p-6 sm:p-10">
          <p className="font-serif text-lg italic leading-relaxed text-forest-dark">
            {story.summary}
          </p>
          <div className="mt-6 space-y-4 whitespace-pre-line text-base leading-relaxed text-bark/85">
            {story.content}
          </div>

          {story.gallery.length > 0 && (
            <div className="mt-10">
              <h2 className="font-serif text-2xl font-bold text-forest-dark">
                Album ảnh chuyến đi
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {story.gallery.map((item, idx) => (
                  <figure
                    key={idx}
                    className="overflow-hidden rounded-2xl border border-stone-border bg-stone-bg/50"
                  >
                    <img
                      src={item.url}
                      alt={item.caption || story.title}
                      className="h-60 w-full object-cover"
                    />
                    {item.caption && (
                      <figcaption className="px-4 py-2.5 text-xs text-sage">
                        {item.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </div>
          )}

          {story.tourSlug && (
            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-forest-dark p-6 text-white">
              <div>
                <p className="font-mono text-xs uppercase text-ember">Muốn đi cung này?</p>
                <h3 className="mt-1 font-serif text-xl font-bold">
                  Xem lịch trình chi tiết tour {story.tourName}
                </h3>
              </div>
              <Link
                href={`/tours/${story.tourSlug}`}
                className="inline-flex items-center gap-2 rounded-full bg-ember px-5 py-2.5 text-sm font-semibold text-white hover:bg-ember-dark"
              >
                <Compass className="h-4 w-4" />
                Xem tour {story.tourName}
              </Link>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
