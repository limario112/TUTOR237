import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  size?: number;
  showNumber?: boolean;
  count?: number;
}

export function StarRating({ rating, size = 16, showNumber = false, count }: StarRatingProps) {
  const fullStars = Math.floor(rating);
  const hasHalf = rating - fullStars >= 0.25 && rating - fullStars < 0.75;
  const roundedStars = rating - fullStars >= 0.75 ? fullStars + 1 : fullStars;

  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => {
          const filled = i < roundedStars;
          const half = i === fullStars && hasHalf;
          return (
            <Star
              key={i}
              size={size}
              className={
                filled
                  ? 'fill-gold-400 text-gold-400'
                  : half
                    ? 'fill-gold-200 text-gold-300'
                    : 'fill-none text-navy-200 dark:text-navy-700'
              }
            />
          );
        })}
      </div>
      {showNumber && (
        <span className="text-sm font-semibold text-navy-700 dark:text-navy-200">
          {rating.toFixed(1)}
        </span>
      )}
      {count !== undefined && (
        <span className="text-xs text-navy-400 dark:text-navy-500">({count})</span>
      )}
    </div>
  );
}
