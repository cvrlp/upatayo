import { homeColumns, photoMosaic } from "./shapes";

export function HomeLoading() {
  return (
    <div aria-hidden>
      <div className={`bg-soft max-md:-mx-edge ${photoMosaic}`} />
      <div className={homeColumns}>
        <div>
          <div className="h-12 max-w-100 rounded-2xl bg-soft" />
          <div className="mt-4 h-12 max-w-56 rounded-2xl bg-soft" />
        </div>
        <div className="h-64 rounded-[1.75rem] ring-1 ring-line lg:col-start-2 lg:row-span-2 lg:row-start-1" />
      </div>
    </div>
  );
}
