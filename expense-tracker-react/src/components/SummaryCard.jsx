
function SummaryCard(props) {

    return (
        <div className="summary-card">

            <p>{props.title}</p>

            <h2>{props.value}</h2>

        </div>
    );

}

export default SummaryCard;
