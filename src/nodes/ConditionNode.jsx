import BaseBuilderNode from "./BaseBuilderNode";

const indicator = {
  fontSize: "9px",
  color: "#ff9800",
  marginTop: "2px",
  display: "flex",
  alignItems: "center",
  gap: "3px",
};

export default function ConditionNode(props) {
  return (
    <BaseBuilderNode {...props}>
      <div style={indicator}>
        <span style={{ fontSize: "11px" }}>&#9671;</span> branch
      </div>
    </BaseBuilderNode>
  );
}
