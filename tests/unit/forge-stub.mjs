import { registerHooks } from 'node:module';

registerHooks({
  resolve: (specifier, context, next) => (specifier === '@forge/llm'
    ? { url: 'data:text/javascript,export const chat = () => {}', shortCircuit: true }
    : next(specifier, context)),
});
