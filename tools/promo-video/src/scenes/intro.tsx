import { makeScene2D, Txt } from "@motion-canvas/2d";
import { createRef, waitFor } from "@motion-canvas/core";

export default makeScene2D(function* (view) {
  const title = createRef<Txt>();
  view.add(
    <Txt
      ref={title}
      text="Your infrastructure. Your models. Your intelligence."
      fill="#ffffff"
      fontSize={56}
      opacity={0}
    />,
  );
  yield* title().opacity(1, 0.8);
  yield* waitFor(1.2);
});
