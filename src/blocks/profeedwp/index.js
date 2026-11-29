// Entry file for block
import { registerBlockType } from '@wordpress/blocks';

// Lets webpack process CSS, SASS or SCSS files referenced in JavaScript files.
import './editor.scss';
import './style.scss';

// Internal dependencies
import Edit from './edit';
import save, { saveWithLegacyFontSizes, saveWithPxColumnVariables } from './save';
import metadata from './block.json';

registerBlockType(metadata.name, {
  ...metadata,
  ...window.profeedwpSettings?.blockMetadata,
  edit: Edit,
  save,
  deprecated: [
    {
      attributes: metadata.attributes,
      supports: metadata.supports,
      save: saveWithLegacyFontSizes,
    },
    {
      attributes: metadata.attributes,
      supports: metadata.supports,
      save: saveWithPxColumnVariables,
    },
  ],
});
