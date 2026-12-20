# Apple interaction and motion review

Use the target platform’s native controls and conventions where possible. When translating a gesture to the web, preserve the interaction’s purpose and give keyboard and assistive technology users an equivalent action.

## Direct manipulation

Give immediate feedback on press. Track a drag from the original contact point so that the object stays under the pointer. Capture the pointer when appropriate. Preserve normal page scrolling until intent is clear and restore a consistent state on cancellation, interruption or loss of capture.

Track position and velocity over recent samples. Choose a destination from the projected motion and the available resting positions. Clamp bounds, allow a short resisted overshoot only where it helps and carry release velocity into the settling motion. A new gesture can interrupt the animation from its visible position.

## Continuity

Keep the selected object identifiable across transitions. Anchor expansion at the triggering control, maintain spatial order and reverse the transition on dismissal. Avoid moving unrelated controls under the pointer. Restore focus to the initiating element when a sheet closes.

For web interfaces, coalesce visual updates in animation frames and prefer transforms or opacity for moving elements. Test on the slowest intended device. Verify response to a fast flick, slow drag, tap during a transition, escape, cancellation and viewport change.

## Accessibility

Honor reduced motion and reduced transparency. Preserve hierarchy without relying on blur or depth. Offer visible controls for gesture actions and label their states. Check text enlargement, focus order, contrast, target size and the interaction with platform navigation gestures.
