const STORAGE_KEY = 'meet-participants';

function loadParticipantData() {
    try {
        const storedData = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (storedData && typeof storedData === 'object' && !Array.isArray(storedData)) {
            return storedData;
        }
    } catch (error) {
        console.warn('Could not read Meet participant checklist state:', error);
    }

    try {
        localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
        console.warn('Could not clear invalid Meet participant checklist state:', error);
    }
    return {};
}

let participantData = loadParticipantData();
let participantObserver = null;
let observedParticipantContainer = null;
let setupObserver = null;

function initialize() {
    setupObserver = new MutationObserver(setupParticipantObserver);
    setupObserver.observe(document.documentElement, {
        attributes: false,
        childList: true,
        subtree: true,
    });

    setupParticipantObserver();
}

function setupParticipantObserver() {
    const participantContainer = document.querySelector('[aria-label="Participants"]');

    if (!participantContainer) {
        return;
    }

    if (participantContainer !== observedParticipantContainer) {
        participantObserver?.disconnect();
        participantObserver = new MutationObserver(addCheckBoxes);
        participantObserver.observe(participantContainer, {
            attributes: false,
            childList: true,
            subtree: true,
        });
        observedParticipantContainer = participantContainer;
    }

    addCheckBoxes();
}

function addCheckBoxes() {
    const participantsNL = document.querySelectorAll('[role="listitem"]');
    for (const participantN of participantsNL) {
        if (participantN.children[0]?.classList.contains('checklist-wrapper')) {
            continue;
        }

        const participantName = getParticipantName(participantN);
        if (!participantName) {
            continue;
        }

        const checkbox = Object.assign(document.createElement('input'), {
            type: "checkbox",
            className: "checklist",
            onclick: handleChecklist,
        });

        const checkNameWrap = Object.assign(document.createElement('label'), {
            style: "display: flex; align-items: center; cursor: pointer;",
            className: 'checklist-wrapper',
        });
        checkNameWrap.appendChild(checkbox);
        checkNameWrap.appendChild(participantN.firstElementChild);
        participantN.prepend(checkNameWrap);

        checkbox.setAttribute('data-participant', participantName);
        checkbox.checked = participantData[participantName] === true;
    }
}

function getParticipantName(participantElement) {
    try {
        const participantName = participantElement.children[0]?.children[1]?.children[1]?.children[0]?.children[0]?.innerText?.trim();
        if (participantName) {
            return participantName;
        }
    } catch (error) {
        console.warn('Could not read participant name from Meet DOM:', error);
    }

    return participantElement.textContent?.trim() || null;
}

function handleChecklist() {
    const participantName = this.getAttribute('data-participant');
    if (!participantName) {
        return;
    }

    participantData[participantName] = this.checked;

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(participantData));
    } catch (error) {
        console.warn('Could not save Meet participant checklist state:', error);
    }
}

window.addEventListener('pagehide', () => {
    try {
        localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
        console.warn('Could not clear Meet participant checklist state:', error);
    }
});

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
} else {
    initialize();
}