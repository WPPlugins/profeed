import { Button, Modal } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';

export const freeThemes = ['default', 'minimal', 'barebone', 'social'];
export const allThemes = ['default', 'dark', 'minimal', 'corporate', 'barebone', 'vibrant', 'gallery', 'modern', 'linkedin', 'social', 'fan', 'flip'];

export function getThemeName(theme) {
  return {
    default: __('Default', 'profeed'),
    dark: __('Dark', 'profeed'),
    minimal: __('Minimal', 'profeed'),
    corporate: __('Corporate', 'profeed'),
    barebone: __('Barebone', 'profeed'),
    vibrant: __('Vibrant', 'profeed'),
    gallery: __('Gallery', 'profeed'),
    modern: __('Modern', 'profeed'),
    linkedin: __('LinkedIn', 'profeed'),
    social: __('Social', 'profeed'),
    fan: __('Fan', 'profeed'),
    flip: __('Flip', 'profeed'),
  }[theme];
}

function getProThemeDescription(theme) {
  return {
    dark: __('Deep navy cards with light text and blue accents.', 'profeed'),
    corporate: __('Clean white cards with structured typography and blue accents.', 'profeed'),
    vibrant: __('Purple gradients and large images give posts a bolder look.', 'profeed'),
    gallery: __('Large images take the lead, with post text that slides into view on hover.', 'profeed'),
    modern: __('Image tiles with headlines that stay visible over the photo.', 'profeed'),
    linkedin: __('Cards styled to feel familiar to readers of the LinkedIn feed.', 'profeed'),
    fan: __('Image cards fan out on wide screens and turn over to reveal the post.', 'profeed'),
    flip: __('Image cards turn over to reveal the full post and its LinkedIn link.', 'profeed'),
  }[theme];
}

export function ProThemeDialog({ theme, previewBaseUrl, upgradeUrl, onClose }) {
  return (
    <Modal title={getThemeName(theme)} onRequestClose={onClose} className="profeedwp-theme-dialog">
      <p>{getProThemeDescription(theme)}</p>
      <figure className="profeedwp-theme-dialog__sample">
        <figcaption>{__('Sample preview', 'profeed')}</figcaption>
        <img src={`${previewBaseUrl}${theme}.webp`} alt="" width="1160" height="520" />
      </figure>
      <div className="profeedwp-theme-dialog__upgrade">
        <p>{__('This theme is available with ProFeedWP Pro.', 'profeed')}</p>
        <Button variant="secondary" href={upgradeUrl} target="_blank" rel="noopener noreferrer">
          {__('Unlock with Pro', 'profeed')}
        </Button>
      </div>
    </Modal>
  );
}

const ThemePreview = ({ theme, isSelected, isProPreview, onClick }) => {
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
      fan: { background: 'linear-gradient(135deg, #e9e2d8, #c3d4d4)', color: '#193c43' },
      flip: { background: 'linear-gradient(135deg, #183945, #37636b)', color: '#fff' },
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

  const name = getThemeName(theme);

  return (
    <button
      className="profeedwp-theme-tile"
      type="button"
      style={getThemePreviewStyles()}
      onClick={onClick}
      aria-haspopup={isProPreview ? 'dialog' : undefined}
      aria-pressed={isProPreview ? undefined : isSelected}
      aria-label={isProPreview ? sprintf(
        /* translators: %s: theme name. */
        __('Preview %s (Pro theme)', 'profeed'), name,
      ) : name}
    >
      <span style={{
        position: 'absolute',
        top: isProPreview ? '25px' : '8px',
        left: '12px',
        fontSize: '12px',
        fontWeight: '600',
        textShadow: '0 1px 2px rgba(0,0,0,0.1)',
      }}>
        {name}
      </span>
      {isProPreview && <span className="profeedwp-theme-tile__badge" aria-hidden="true">{__('PRO', 'profeed')}</span>}
      
      {/* Theme preview elements */}
      {(theme === 'fan' || theme === 'flip') && <span aria-hidden="true" style={{ position: 'absolute', left: '35%', bottom: '10px', display: 'flex' }}>
        {[0, 1, 2].map((index) => <span key={index} style={{ display: 'block', width: '24px', height: '34px', background: index === 1 ? '#f2e7d7' : '#6d969c', border: '1px solid #fff', borderRadius: '4px', marginLeft: theme === 'fan' ? '-8px' : '3px', transform: theme === 'fan' ? `translateY(${index === 1 ? -4 : 0}px) rotate(${(index - 1) * 16}deg)` : 'none' }} />)}
      </span>}
      <span aria-hidden="true" style={{
        position: 'absolute',
        bottom: '8px',
        left: '12px',
        right: '12px',
        display: 'flex',
        gap: '4px',
      }}>
        <span style={{
          width: '20px',
          height: '12px',
          borderRadius: '2px',
          background: 'rgba(255,255,255,0.3)',
        }} />
        <span style={{
          width: '30px',
          height: '12px',
          borderRadius: '2px',
          background: 'rgba(255,255,255,0.2)',
        }} />
        <span style={{
          width: '25px',
          height: '12px',
          borderRadius: '2px',
          background: 'rgba(255,255,255,0.25)',
        }} />
      </span>
      
      {isSelected && (
        <span aria-hidden="true" style={{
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
        </span>
      )}
    </button>
  );
};

export default ThemePreview; 
