import BaseBuilderNode from "./BaseBuilderNode";

const indicator = {
  fontSize: "9px",
  color: "#9c27b0",
  marginTop: "2px",
  display: "flex",
  alignItems: "center",
  gap: "3px",
};

export default function ActionNode(props) {
  return (
    <BaseBuilderNode {...props}>
      <div style={indicator}>
        <span style={{ fontSize: "11px" }}>&#9889;</span> execute
      </div>
    </BaseBuilderNode>
  );
}
