import logoWebp from '../assets/logo.webp';
import logoPng from '../assets/logo.png';

export default function BrandMark({ compact = false }) {
  if (compact) {
    return (
      <img
        src="/favicon.png"
        alt="DU Exam Track"
        width={64}
        height={64}
        decoding="async"
        className="aspect-square h-9 w-9 object-contain select-none"
      />
    );
  }

  return (
    <picture className="inline-block">
      <source srcSet={logoWebp} type="image/webp" />
      <img
        src={logoPng}
        alt="DU Exam Track — Your Exams. Your Dates. Your Plan."
        width={404}
        height={110}
        fetchPriority="high"
        decoding="async"
        className="aspect-[948/258] h-8 w-auto max-w-[58vw] object-contain select-none sm:h-10 lg:h-11 sm:max-w-none"
      />
    </picture>
  );
}
