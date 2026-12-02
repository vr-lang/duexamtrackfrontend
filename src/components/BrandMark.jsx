import logoImg from '../assets/logo.png';

export default function BrandMark({ compact = false }) {
  if (compact) {
    return (
      <img
        src="/favicon.png"
        alt="DU Exam Track"
        className="aspect-square h-9 w-9 object-contain select-none"
      />
    );
  }

  return (
    <img
      src={logoImg}
      alt="DU Exam Track — Your Exams. Your Dates. Your Plan."
      className="aspect-[948/258] h-8 w-auto max-w-[58vw] object-contain select-none sm:h-10 lg:h-11 sm:max-w-none"
    />
  );
}
