import BaseBuilderNode from "./BaseBuilderNode";

const indicator = {
  fontSize: "9px",
  color: "#1565c0",
  marginTop: "2px",
  display: "flex",
  alignItems: "center",
  gap: "3px",
};

export default function ProcessNode(props) {
  return (
    <BaseBuilderNode {...props}>
      <div style={indicator}>
        <span style={{ fontSize: "11px" }}>&#8644;</span> process
      </div>
    </BaseBuilderNode>
  );
}
