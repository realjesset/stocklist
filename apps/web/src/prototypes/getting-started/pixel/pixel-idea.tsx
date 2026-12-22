import type { FlowProps } from "../flow";
import { Blocks } from "./blocks";
import { Buttons } from "./buttons";
import { City } from "./city";
import type { IdeaId } from "./ideas";

import "./pixel.css";

const COMPONENTS = { blocks: Blocks, buttons: Buttons, city: City };

export const PixelIdea = ({
  flow,
  idea,
}: {
  flow: FlowProps;
  idea: IdeaId;
}) => {
  const Idea = COMPONENTS[idea];
  return <Idea {...flow} />;
};
