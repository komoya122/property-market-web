import React, { memo } from "react";
import { StateSuburbLayer } from "../StateSuburbLayer";
import { StateSuburbMapProps } from "../StateSuburbMapProps";

export const SAMap = memo(function SAMap(props: StateSuburbMapProps) {
  return <StateSuburbLayer stateCode="SA" {...props} />;
});
