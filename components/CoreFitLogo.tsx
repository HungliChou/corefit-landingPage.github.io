import React from 'react';
import logoImage from '../logo-384.webp';

interface LogoProps {
  className?: string;
  /** 顯示尺寸（px），同時寫入 width/height 避免版面位移。 */
  size?: number;
  /** 裝飾用或旁邊已有品牌文字時保持空字串。 */
  alt?: string;
}

/** 完整的 App 圖示（黑底方塊），用在「下載」這類代表 App 本身的地方。 */
const CoreFitLogo: React.FC<LogoProps> = ({ className = 'w-10 h-10', size = 40, alt = '' }) => {
  return <img src={logoImage} alt={alt} width={size} height={size} decoding="async" className={className} />;
};

/**
 * 只有圖樣、沒有底的版本，放在品牌文字旁邊（導覽列、頁尾）。
 * 網站底色接近黑色，黑底方塊放上去會糊成一塊、圖樣也會變小。白色那塊在淺色底上會看不見，淺色底請用 CoreFitLogo。
 */
export const CoreFitMark: React.FC<{ className?: string; height?: number }> = ({ className = '', height = 26 }) => {
  // logo-mark.svg 的長寬比是 662:773
  return (
    <img src="/logo-mark.svg" alt="" width={Math.round((height * 662) / 773)} height={height} decoding="async" className={className} />
  );
};

export default CoreFitLogo;
