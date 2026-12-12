import type { ClashCommentType } from "@/types";

export default function ClashComments({
  comments,
}: {
  comments: Array<ClashCommentType>;
}) {
  if (comments.length === 0) return null;

  return (
    <div className="mt-4">
      {comments.map((item, index) => (
        <div
          className="w-full md:w-[600px] rounded-lg p-4 bg-muted mb-4"
          key={item.id ?? `new-${index}`}
        >
          <p className="font-bold">{item.comment}</p>
          <p>{new Date(item.created_at).toDateString()}</p>
        </div>
      ))}
    </div>
  );
}
