const ProgressBar = ({isProgress, mode = "spinner", value = 50, inline = false}) => {
    return (
        <>
            {isProgress && (
                <div className={`progress progress-${mode} ${inline ? 'progress-inline' : ''}`} style={{'--progress-value': `${value}%`}}>
                    <div className='progress-card'>
                        <div className='progress-spinner'></div>
                        <div className='progress-line'></div>
                        <div className='progress-dots'>
                            <span></span>
                            <span></span>
                            <span></span>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default ProgressBar;
