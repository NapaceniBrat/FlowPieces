import InputNode from "../nodes/InputNode";
import ProcessNode from "../nodes/ProcessNode";
import TransformNode from "../nodes/TransformNode";
import ConditionNode from "../nodes/ConditionNode";
import ActionNode from "../nodes/ActionNode";
import OutputNode from "../nodes/OutputNode";
import CustomCodeNode from "../nodes/CustomCodeNode";

export const builderNodeTypes = {
  inputNode: InputNode,
  processNode: ProcessNode,
  transformNode: TransformNode,
  conditionNode: ConditionNode,
  actionNode: ActionNode,
  outputNode: OutputNode,
  customCodeNode: CustomCodeNode,
};
