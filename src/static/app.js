document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function createParticipantItem(participant, activity) {
    const participantItem = document.createElement("li");
    const participantName = document.createElement("span");
    participantName.textContent = participant;
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "participant-remove";
    removeButton.setAttribute("aria-label", `Unregister ${participant} from ${activity}`);
    removeButton.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" />
      </svg>
    `;
    participantItem.append(participantName, removeButton);
    return participantItem;
  }

  function updateActivityCard(activity, participant) {
    const activityCard = [...activitiesList.querySelectorAll(".activity-card")]
      .find((card) => card.dataset.activityName === activity);
    if (!activityCard) {
      return;
    }

    const participantList = activityCard.querySelector(".participant-list");
    participantList.appendChild(createParticipantItem(participant, activity));
    participantList.classList.remove("hidden");
    activityCard.querySelector(".participants-empty").classList.add("hidden");

    const spotsLeft = Number(activityCard.dataset.maxParticipants) - participantList.children.length;
    const availability = activityCard.querySelector(".activity-availability");
    const label = document.createElement("strong");
    label.textContent = "Availability:";
    availability.replaceChildren(label, ` ${spotsLeft} spots left`);
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities", { cache: "no-store" });
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      while (activitySelect.options.length > 1) {
        activitySelect.remove(1);
      }

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";
        activityCard.dataset.maxParticipants = details.max_participants;

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p class="activity-availability"><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <div class="participants">
            <h5>Participants</h5>
            <ul class="participant-list"></ul>
            <p class="participants-empty hidden">No participants yet.</p>
          </div>
        `;

        activityCard.dataset.activityName = name;
        const participantList = activityCard.querySelector(".participant-list");
        details.participants.forEach((participant) => {
          participantList.appendChild(createParticipantItem(participant, name));
        });
        if (details.participants.length === 0) {
          participantList.classList.add("hidden");
          activityCard.querySelector(".participants-empty").classList.remove("hidden");
        }

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  activitiesList.addEventListener("click", async (event) => {
    const removeButton = event.target.closest(".participant-remove");
    if (!removeButton) {
      return;
    }

    const activityCard = removeButton.closest(".activity-card");
    const participant = removeButton.previousElementSibling.textContent;
    const activity = activityCard.dataset.activityName;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(participant)}`,
        { method: "DELETE" }
      );
      const result = await response.json();

      messageDiv.textContent = response.ok ? result.message : result.detail || "An error occurred";
      messageDiv.className = response.ok ? "success" : "error";
      messageDiv.classList.remove("hidden");

      if (response.ok) {
        updateActivityCard(activity, email);
        await fetchActivities();
      }

      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to unregister. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error unregistering participant:", error);
    }
  });

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      if (response.ok) {
        await fetchActivities();
      }

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
