import { Home } from "lucide-react";
import { classNames } from "../lib/format";

export function PropertyMedia({ src, alt, className = "", iconSize = 42 }) {
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        className={classNames("property-media", className)}
        loading="lazy"
      />
    );
  }
  return (
    <div className={classNames("property-media property-media-empty", className)}>
      <Home size={iconSize} strokeWidth={1.4} />
      <span>Sin foto de portada</span>
    </div>
  );
}
