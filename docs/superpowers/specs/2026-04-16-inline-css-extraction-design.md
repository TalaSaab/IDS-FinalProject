# Inline CSS Extraction Design

## Goal

Remove frontend React inline `style={{...}}` usage by moving the declarations into structured CSS files with no behavior or visual regressions, while explicitly deferring backend email-template inline styles to a later phase for compatibility-sensitive handling.

## Scope

### Phase 1: React frontend

- Applies to `frontend/src` only.
- Replace React inline style props with class-based styles in colocated CSS files.
- Keep markup changes minimal and local to the affected component or page.
- Do not perform broader styling cleanup, token consolidation, theme refactors, or structural CSS reorganization.

### Deferred Phase 2: backend email HTML

- Applies to backend-generated email markup with inline `style="..."` attributes.
- Deferred intentionally because email client CSS support is materially different from browser CSS support.
- Phase 1 must not alter backend email rendering behavior or markup.

## Current Project Context

- Frontend stack: React 19, Vite, TypeScript, MUI, Emotion, and app theme overrides.
- Existing styling patterns already include theme-level styling plus imported CSS files such as `frontend/src/theme/fonts.css`.
- Current frontend literal inline style usage is concentrated in `frontend/src/pages/MemberDetails/MemberDetailsSections.tsx`.
- Backend inline styles currently exist in `src/Infrastructure/Authentication/PasswordResetEmailService.cs` and are excluded from this phase.

## Architecture

### Frontend extraction approach

Each inline React style declaration will be converted into a stable CSS class in a stylesheet colocated with the owning page or component. The React markup will switch from `style={{...}}` to `className` with the smallest possible DOM change.

If a style is static, it must move directly into CSS. If a style turns out to be dynamic, Phase 1 may use a narrowly scoped CSS custom property only when needed to preserve exact visual behavior without broader refactoring. Any dynamic case that cannot be migrated safely under that rule should be treated as an explicit exception and documented before implementation proceeds.

### Boundaries

- No new global CSS architecture.
- No migration of MUI `sx` props unless they are literal inline style props and part of the approved scope.
- No backend email CSS conversion in this phase.

## File Strategy

- Place new CSS files next to the page or component that owns the extracted styles.
- Import the stylesheet from the owning frontend module using the existing Vite pipeline.
- Keep naming specific and local so the migration is easy to audit.

Expected Phase 1 files:

- Modify: `frontend/src/pages/MemberDetails/MemberDetailsSections.tsx`
- Create: colocated stylesheet in `frontend/src/pages/MemberDetails/`

Possible additional files may be added only if implementation discovers more frontend inline style cases under `frontend/src`.

## Verification Standard

The verification bar for this work is intentionally stronger than a normal refactor because the stated requirement is zero regressions and zero risk.

### Required gates

1. Static scope gate
   Search `frontend/src` and fail verification if any React inline `style={{...}}` remains, excluding only cases documented as approved exceptions.
2. Build gate
   Run frontend type/build validation after the migration to catch integration or import issues.
3. Visual regression gate
   Capture before-and-after screenshots for every affected frontend state and compare them.
4. Interaction gate
   Exercise affected user flows so the migration does not preserve visuals while breaking behavior.
5. Deferred-scope gate
   Confirm backend email inline styles were not modified in Phase 1 and remain tracked as deferred work.

### Visual coverage rule

Every migrated React inline-style location must have paired before-and-after screenshots covering the rendered states that depend on the styled element. Manual spot checks alone are not sufficient for completion.

## Testing Strategy

- Follow TDD during implementation: identify the affected UI behavior first, capture or write the failing verification artifact first, then migrate the style, then rerun verification until green.
- Prefer targeted verification around the affected page rather than broad unrelated test expansion.
- If automated browser coverage exists or can be added safely for the affected page, use it to support screenshot and interaction verification.

## Success Criteria

Phase 1 is complete only when all of the following are true:

- No React inline `style={{...}}` remains within the approved `frontend/src` scope except explicit documented exceptions.
- The affected frontend UI matches pre-migration rendering in the verified states.
- The frontend build and type validation pass.
- The affected interactions continue to work in the verified flows.
- Backend email inline styles remain unchanged and are documented as deferred Phase 2 work.

## Risks And Controls

### Risk: visually equivalent CSS changes alter timing or rendering details

Control:
Use screenshot comparison on the exact affected states and preserve declaration values exactly unless change is required for CSS syntax.

### Risk: dynamic inline values do not translate cleanly to static CSS

Control:
Allow narrowly scoped CSS custom properties only when needed to preserve exact behavior. Otherwise stop and document the exception instead of forcing a risky rewrite.

### Risk: backend email styles are accidentally included in the refactor

Control:
Keep backend email files out of Phase 1 edits and verify no backend email style markup changed.

## Out Of Scope

- Reworking MUI theme structure
- Consolidating repeated style values across the application
- Replacing email-template inline CSS
- Broad visual redesign or page cleanup
