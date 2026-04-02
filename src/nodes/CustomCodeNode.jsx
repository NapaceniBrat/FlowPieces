import BaseBuilderNode from "./BaseBuilderNode";

const indicator = {
  fontSize: "9px",
  color: "#607d8b",
  marginTop: "2px",
  display: "flex",
  alignItems: "center",
  gap: "3px",
};

export default function CustomCodeNode(props) {
  return (
    <BaseBuilderNode {...props}>
      <div style={indicator}>
        <span style={{ fontFamily: "Consolas, monospace", fontSize: "10px" }}>&lt;/&gt;</span> code
      </div>
    </BaseBuilderNode>
  );
}
