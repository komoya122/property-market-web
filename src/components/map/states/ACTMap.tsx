import React, { memo } from "react";
import { StateSuburbLayer } from "../StateSuburbLayer";
import { StateSuburbMapProps } from "../StateSuburbMapProps";

export const ACTMap = memo(function ACTMap(props: StateSuburbMapProps) {
  return <StateSuburbLayer stateCode="ACT" {...props} />;
});
