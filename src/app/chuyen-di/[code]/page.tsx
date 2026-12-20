import { Suspense } from "react";
import { CustomerMagicForm } from "@/components/ops/CustomerMagicForm";

export const dynamic = "force-dynamic";

export default async function CustomerMagicPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-stone-bg text-sm text-sage">
          Đang tải hồ sơ chuyến đi...
        </div>
      }
    >
      <CustomerMagicForm bookingCode={code} />
    </Suspense>
  );
}
