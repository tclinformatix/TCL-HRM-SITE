import { SETUP_GROUPS, STEPS } from '../config/steps';
import ProgressHeader from '../shared/ProgressHeader';
import StepCard from '../shared/StepCard';

/**
 * The Guided Setup Hub landing view: progress summary + grouped step list.
 */
const SetupOverview = ({ statuses, loading, doneCount, totalRequired, onOpen }) => (
    <>
        <ProgressHeader done={doneCount} total={totalRequired} loading={loading} />

        {SETUP_GROUPS.map((group) => {
            const groupSteps = STEPS.filter((s) => s.group === group);
            if (!groupSteps.length) return null;
            return (
                <div key={group} className="mb-4">
                    <h6
                        className="text-uppercase text-muted fw-semibold mb-2 ms-1"
                        style={{
 letterSpacing: '.04em',
fontSize: '.72rem' 
}}
                    >
                        {group}
                    </h6>
                    {groupSteps.map((step) => (
                        <StepCard key={step.key} step={step} state={statuses[step.key]} onOpen={onOpen} />
                    ))}
                </div>
            );
        })}
    </>
);

export default SetupOverview;