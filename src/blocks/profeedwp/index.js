// Entry file for block
import { registerBlockType } from '@wordpress/blocks';

// Lets webpack process CSS, SASS or SCSS files referenced in JavaScript files.
import './editor.scss';
import './style.scss';

// Internal dependencies
import Edit from './edit';
import save, { saveBeforeCompactCards, saveWithLegacyFontSizes, saveWithPxColumnVariables } from './save';
import metadata from './block.json';
import legacyMetadata from './deprecated-attributes.json';

// The old schema supplies saved defaults that may be absent from block comments.
function migrateBeforeCompactCards({ carouselShowArrows, ...attributes }) {
  return {
    ...attributes,
    compactCards: false,
    columnsMode: 'manual',
    carouselNavigation: carouselShowArrows ? 'arrows' : 'none',
  };
}

registerBlockType(metadata.name, {
  ...metadata,
  ...window.profeedwpSettings?.blockMetadata,
  edit: Edit,
  save,
  deprecated: [saveBeforeCompactCards, saveWithLegacyFontSizes, saveWithPxColumnVariables].map(legacySave => ({
    ...legacyMetadata,
    save: legacySave,
    migrate: migrateBeforeCompactCards,
  })),
});
