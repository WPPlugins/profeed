import { __ } from '@wordpress/i18n';

const ThemePreview = ({ theme, isSelected, onClick }) => {
  const getThemePreviewStyles = () => {
    const baseStyles = {
      width: '100%',
      height: '80px',
      borderRadius: '8px',
      border: '2px solid transparent',
      cursor: 'pointer',
      position: 'relative',
      overflow: 'hidden',
      transition: 'all 0.2s ease',
    };

    const themeStyles = {
      default: {
        background: 'linear-gradient(135deg, #0077b5 0%, #005885 100%)',
        color: '#fff',
      },
      dark: {
        background: 'linear-gradient(135deg, #15202b 0%, #192734 100%)',
        color: '#fff',
      },
      minimal: {
        background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
        color: '#2c3e50',
        border: '2px solid #ecf0f1',
      },
      corporate: {
        background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)',
        color: '#fff',
      },
      barebone: {
        background: 'linear-gradient(135deg, #ffffff 0%, #f9f9f9 100%)',
        color: '#333333',
        border: '2px solid #dddddd',
      },
      vibrant: {
        background: 'linear-gradient(135deg, #8B5A8C 0%, #6B3A6B 100%)',
        color: '#fff',
      },
      gallery: {
        background: 'linear-gradient(135deg, #000000 0%, #434343 100%)',
        color: '#fff',
      },
      modern: {
        background: 'linear-gradient(135deg, #2c3e50 0%, #34495e 100%)',
        color: '#fff',
      },
      linkedin: {
        background: 'linear-gradient(135deg, #0a66c2 0%, #004182 100%)',
        color: '#fff',
      },
      social: {
        background: 'linear-gradient(135deg, #ffffff 0%, #eef3f8 100%)',
        color: '#1d2226',
        border: '2px solid #d6dde5',
      },
    };

    return {
      ...baseStyles,
      ...themeStyles[theme],
      border: isSelected ? '2px solid #007cba' : themeStyles[theme].border || '2px solid transparent',
      transform: isSelected ? 'scale(1.02)' : 'scale(1)',
    };
  };

  const getThemeName = () => {
    const names = {
      default: __('Default'),
      dark: __('Dark'),
      minimal: __('Minimal'),
      corporate: __('Corporate'),
      barebone: __('Barebone'),
      vibrant: __('Vibrant'),
      gallery: __('Gallery'),
      modern: __('Modern'),
      linkedin: __('LinkedIn'),
      social: __('Social'),
    };
    return names[theme] || theme;
  };

  return (
    <div
      style={getThemePreviewStyles()}
      onClick={onClick}
      title={`${getThemeName()} ${__('Theme')}`}
    >
      <div style={{
        position: 'absolute',
        top: '8px',
        left: '12px',
        fontSize: '12px',
        fontWeight: '600',
        textShadow: '0 1px 2px rgba(0,0,0,0.1)',
      }}>
        {getThemeName()}
      </div>
      
      {/* Theme preview elements */}
      <div style={{
        position: 'absolute',
        bottom: '8px',
        left: '12px',
        right: '12px',
        display: 'flex',
        gap: '4px',
      }}>
        <div style={{
          width: '20px',
          height: '12px',
          borderRadius: '2px',
          background: 'rgba(255,255,255,0.3)',
        }} />
        <div style={{
          width: '30px',
          height: '12px',
          borderRadius: '2px',
          background: 'rgba(255,255,255,0.2)',
        }} />
        <div style={{
          width: '25px',
          height: '12px',
          borderRadius: '2px',
          background: 'rgba(255,255,255,0.25)',
        }} />
      </div>
      
      {isSelected && (
        <div style={{
          position: 'absolute',
          top: '8px',
          right: '8px',
          width: '16px',
          height: '16px',
          borderRadius: '50%',
          background: '#007cba',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <svg width="8" height="6" viewBox="0 0 8 6" fill="none">
            <path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      )}
    </div>
  );
};

export default ThemePreview; 
