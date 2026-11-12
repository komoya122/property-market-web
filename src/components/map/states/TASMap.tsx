import React, { memo } from "react";
import { StateSuburbLayer } from "../StateSuburbLayer";
import { StateSuburbMapProps } from "../StateSuburbMapProps";

export const TASMap = memo(function TASMap(props: StateSuburbMapProps) {
  return <StateSuburbLayer stateCode="TAS" {...props} />;
});
