import type { FlowProps } from "../flow";
import { Blocks } from "./blocks";
import { City } from "./city";
import type { IdeaId } from "./ideas";
import { Vending } from "./vending";

import "./pixel.css";

const COMPONENTS = { blocks: Blocks, city: City, vending: Vending };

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
