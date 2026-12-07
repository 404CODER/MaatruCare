import React, { useState } from 'react';
import { Package } from 'lucide-react';
import heroImg from '@/assets/images/shop_hero_maternal_1796530820299.jpg';
import medicinesImg from '@/assets/images/cat_medicines_care_1796530821123.jpg';
import babyImg from '@/assets/images/cat_baby_products_1796530822660.jpg';
import pregnancyImg from '@/assets/images/cat_pregnancy_essentials_1796530824831.jpg';
import postpartumImg from '@/assets/images/cat_postpartum_care_1796530824726.jpg';
import nutritionImg from '@/assets/images/cat_nutrition_wellness_1796530824449.jpg';
import prodPrenatalImg from '@/assets/images/prod_prenatal_vitamins_1796533745474.jpg';
import prodBpMonitorImg from '@/assets/images/prod_bp_monitor_1796533746968.jpg';
import prodNewbornLayetteImg from '@/assets/images/prod_newborn_layette_1796533745852.jpg';
import prodPregnancyPillowImg from '@/assets/images/prod_pregnancy_pillow_1796533747207.jpg';
import prodPostpartumKitImg from '@/assets/images/prod_postpartum_kit_1796533746670.jpg';
import prodDryFruitsImg from '@/assets/images/prod_dry_fruits_jar_1796533747007.jpg';
import prodDiapersWipesImg from '@/assets/images/prod_diapers_wipes_1796537327540.jpg';
import prodBabySkincareImg from '@/assets/images/prod_baby_skincare_wash_1796537329874.jpg';
import prodBreastPumpImg from '@/assets/images/prod_breast_pump_nursing_1796537328053.jpg';
import prodMaternityDressBeltImg from '@/assets/images/prod_maternity_dress_belt_1796537329301.jpg';
import prodThermometerTestkitImg from '@/assets/images/prod_thermometer_testkit_1796537329262.jpg';
import prodInsulatedBottleSnacksImg from '@/assets/images/prod_insulated_bottle_snacks_1796537330768.jpg';

export const SHOP_HERO_IMAGE = heroImg;

const BUNDLED_IMAGE_MAP: Record<string, string> = {
  '/src/assets/images/shop_hero_maternal_1796530820299.jpg': heroImg,
  '/src/assets/images/cat_medicines_care_1796530821123.jpg': medicinesImg,
  '/src/assets/images/cat_baby_products_1796530822660.jpg': babyImg,
  '/src/assets/images/cat_pregnancy_essentials_1796530824831.jpg': pregnancyImg,
  '/src/assets/images/cat_postpartum_care_1796530824726.jpg': postpartumImg,
  '/src/assets/images/cat_nutrition_wellness_1796530824449.jpg': nutritionImg,
  '/src/assets/images/prod_prenatal_vitamins_1796533745474.jpg': prodPrenatalImg,
  '/src/assets/images/prod_bp_monitor_1796533746968.jpg': prodBpMonitorImg,
  '/src/assets/images/prod_newborn_layette_1796533745852.jpg': prodNewbornLayetteImg,
  '/src/assets/images/prod_pregnancy_pillow_1796533747207.jpg': prodPregnancyPillowImg,
  '/src/assets/images/prod_postpartum_kit_1796533746670.jpg': prodPostpartumKitImg,
  '/src/assets/images/prod_dry_fruits_jar_1796533747007.jpg': prodDryFruitsImg,
  '/src/assets/images/prod_diapers_wipes_1796537327540.jpg': prodDiapersWipesImg,
  '/src/assets/images/prod_baby_skincare_wash_1796537329874.jpg': prodBabySkincareImg,
  '/src/assets/images/prod_breast_pump_nursing_1796537328053.jpg': prodBreastPumpImg,
  '/src/assets/images/prod_maternity_dress_belt_1796537329301.jpg': prodMaternityDressBeltImg,
  '/src/assets/images/prod_thermometer_testkit_1796537329262.jpg': prodThermometerTestkitImg,
  '/src/assets/images/prod_insulated_bottle_snacks_1796537330768.jpg': prodInsulatedBottleSnacksImg,
};

export const BUNDLED_SHOP_IMAGE_PATHS = Object.keys(BUNDLED_IMAGE_MAP);

export function resolveShopImageUrl(rawUrl?: string | null): string {
  if (!rawUrl || typeof rawUrl !== 'string') return heroImg;
  const trimmed = rawUrl.trim();
  if (BUNDLED_IMAGE_MAP[trimmed]) {
    return BUNDLED_IMAGE_MAP[trimmed];
  }
  if (trimmed.startsWith('/api/shop/images/') || trimmed.startsWith('/assets/')) {
    return trimmed;
  }
  if (/^https:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return heroImg;
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

interface ShopImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const ShopImage: React.FC<ShopImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
}) => {
  const [failed, setFailed] = useState(false);
  const resolved = resolveShopImageUrl(src);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#FBF2F5] via-[#F4F0FA] to-[#EEF6FC] text-[var(--color-text-secondary)] p-4 text-center ${className}`}
      >
        <Package className="w-7 h-7 text-[var(--color-text-brand)] opacity-70" aria-hidden="true" />
        <span className="text-xs font-semibold line-clamp-2 max-w-[160px]">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
