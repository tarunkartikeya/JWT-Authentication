package mth.services;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import mth.models.Task;
import mth.repository.TaskRepository;

@Service
public class TaskService {

	@Autowired
	TaskRepository TR;

	public Object addTask(Task T) {
		Map<String, Object> response = new HashMap<>();
		try {
			if (T.getStatus() == null || T.getStatus().trim().isEmpty()) {
				T.setStatus("Not Started");
			}
			if (T.getPriority() == null || T.getPriority().trim().isEmpty()) {
				T.setPriority("Medium");
			}

			if (T.getDateAssigned() == null || T.getDateAssigned().trim().isEmpty()) {
				T.setDateAssigned(LocalDate.now().toString());
			}

			TR.save(T);

			if (T.getTaskId() == null || T.getTaskId().trim().isEmpty()) {
				T.setTaskId(String.format("TASK-%03d", T.getId()));
				TR.save(T);
			}

			response.put("code", 200);
			response.put("message", "Task has been added.");
			response.put("task", T);
		} catch (Exception e) {
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}

	public Object listTask() {
		Map<String, Object> response = new HashMap<>();
		try {
			response.put("code", 200);
			response.put("tasks", TR.findAll());
		} catch (Exception e) {
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}

	public Object deleteTask(Long id) {
		Map<String, Object> response = new HashMap<>();
		try {
			if (!TR.existsById(id)) {
				response.put("code", 404);
				response.put("message", "Task not found.");
				return response;
			}

			TR.deleteById(id);
			response.put("code", 200);
			response.put("message", "Task has been deleted.");
			response.put("id", id);
		} catch (Exception e) {
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}
}
