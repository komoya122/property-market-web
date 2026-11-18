import React, { memo } from "react";
import { StateSuburbLayer } from "../StateSuburbLayer";
import { StateSuburbMapProps } from "../StateSuburbMapProps";

export const NSWMap = memo(function NSWMap(props: StateSuburbMapProps) {
  return <StateSuburbLayer stateCode="NSW" {...props} />;
});
