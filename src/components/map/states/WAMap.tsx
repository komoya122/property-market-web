import React, { memo } from "react";
import { StateSuburbLayer } from "../StateSuburbLayer";
import { StateSuburbMapProps } from "../StateSuburbMapProps";

export const WAMap = memo(function WAMap(props: StateSuburbMapProps) {
  return <StateSuburbLayer stateCode="WA" {...props} />;
});
