import { STORIES, useStories } from "./sample-stories";

/** The phone's news, as the app lists it. A story says more once it is pressed. */
export const ClassicNews = () => {
  const { ending, onPress, open } = useStories();

  return (
    <div className="no-scrollbar h-full scroll-pb-24 overflow-y-auto overscroll-contain px-4 pt-3 pb-24">
      <h2 className="font-heading text-2xl leading-tight font-semibold tracking-tight">
        News
      </h2>
      <p className="text-sm text-muted-foreground">
        Not financial advice. Not news.
      </p>
      <ul className="mt-2">
        {STORIES.map(({ headline, id, source, story }) => (
          <li key={id} className="border-b last:border-b-0">
            <button
              type="button"
              aria-expanded={open === id}
              onClick={() => {
                onPress(id);
              }}
              className="w-full rounded-lg py-4 text-left outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="block text-sm font-medium text-muted-foreground">
                {source}
              </span>
              <span className="mt-0.5 block font-heading text-lg leading-snug font-medium text-pretty">
                {headline}
              </span>
            </button>
            {open === id && (
              <p className="pb-4 text-sm text-pretty text-muted-foreground">
                {story}
              </p>
            )}
          </li>
        ))}
      </ul>
      <output className="mt-4 block text-center text-sm text-balance text-muted-foreground">
        {ending}
      </output>
    </div>
  );
};
