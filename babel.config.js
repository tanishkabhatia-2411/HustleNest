const transformImportMetaEnvPlugin = ({ types: t }) => ({
  name: 'transform-import-meta-for-jest',
  visitor: {
    MetaProperty(path) {
      if (
        path.node.meta.name === 'import' &&
        path.node.property.name === 'meta'
      ) {
        path.replaceWith(
          t.objectExpression([
            t.objectProperty(
              t.identifier('env'),
              t.memberExpression(
                t.identifier('process'),
                t.identifier('env')
              )
            ),
          ])
        );
      }
    },
  },
});

export default function babelConfig(api) {
  const isTest = api.env('test');
  return {
    presets: [
      [
        '@babel/preset-env',
        {
          targets: { node: 'current' },
          modules: isTest ? 'commonjs' : false,
        },
      ],
      [
        '@babel/preset-react',
        {
          runtime: 'automatic',
        },
      ],
    ],
    plugins: isTest ? [transformImportMetaEnvPlugin] : [],
  };
}
