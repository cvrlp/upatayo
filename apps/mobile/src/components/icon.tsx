import { Picture } from "./picture";

const icons = {
  back: require("../../assets/icons/back.svg"),
  bath: require("../../assets/icons/bath.svg"),
  bed: require("../../assets/icons/bed.svg"),
  calendar: require("../../assets/icons/calendar.svg"),
  heart: require("../../assets/icons/heart.svg"),
  "heart-filled": require("../../assets/icons/heart-filled.svg"),
  paw: require("../../assets/icons/paw.svg"),
  search: require("../../assets/icons/search.svg"),
  size: require("../../assets/icons/size.svg"),
  sofa: require("../../assets/icons/sofa.svg"),
};

interface IconProps {
  name: keyof typeof icons;
  className: string;
  tintColorClassName?: string;
}

export function Icon({
  name,
  className,
  tintColorClassName = "accent-black",
}: IconProps) {
  return (
    <Picture
      source={icons[name]}
      className={className}
      tintColorClassName={tintColorClassName}
      contentFit="contain"
    />
  );
}
