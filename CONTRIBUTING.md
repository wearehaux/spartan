# Contributing

Spartan is a set of Lit web components and design tokens. You need Node 26 and pnpm.

```sh
pnpm install
pnpm storybook   # http://127.0.0.1:6006
```

## Make a change

1. Branch from `dev`.
2. Change the component in `packages/components/src/components`, or the tokens in `tokens/source.json`. `packages/tokens/tokens.css` is generated; run `pnpm tokens:build` instead of editing it.
3. Add or update a story, and test keyboard use and every state you touched.
4. Run the checks:

   ```sh
   pnpm tokens:check
   pnpm typecheck
   pnpm test
   pnpm test:e2e
   pnpm test:stories
   ```

5. If people who install the packages will notice the change, run `pnpm changeset`. [RELEASING.md](RELEASING.md) explains which size to choose.
6. Open a pull request into `dev`. It is squash merged when `validate` passes.

## Rules

- Components use only the generated `--sp-*` variables for color, size and type.
- A package may not import files from outside its own folder.
- Use [Phosphor](https://phosphoricons.com) icons everywhere: in stories, in development and inside the shipped components. Never add Central Icons artwork: its license forbids sharing it. The README explains how to add an icon to a component.
- Do not use em dashes in code or docs.

Larger choices and their reasons are in [decisions/](decisions/README.md). By contributing, you agree that your work is under the [MIT license](LICENSE).
