import BaseBuilderNode from "./BaseBuilderNode";

const indicator = {
  fontSize: "9px",
  color: "#4caf50",
  marginTop: "2px",
  display: "flex",
  alignItems: "center",
  gap: "3px",
};

export default function InputNode(props) {
  return (
    <BaseBuilderNode {...props}>
      <div style={indicator}>
        <span style={{ fontSize: "11px" }}>&#9654;</span> source
      </div>
    </BaseBuilderNode>
  );
}
